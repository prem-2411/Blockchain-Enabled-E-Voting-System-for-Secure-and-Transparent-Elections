package blockchain

import (
	"context"
	"crypto/ecdsa"
	"fmt"
	"math/big"
	"strings"

	"github.com/ethereum/go-ethereum"
	"github.com/ethereum/go-ethereum/accounts/abi"
	"github.com/ethereum/go-ethereum/common"
	"github.com/ethereum/go-ethereum/core/types"
	"github.com/ethereum/go-ethereum/crypto"
	"github.com/ethereum/go-ethereum/ethclient"
	"github.com/pushkar-gr/bc/relayer/bindings"
)

const (
	// gasLimitCastVote is the gas limit for the castVote transaction.
	// ZK proof verification is compute-heavy; 300 000 provides ample headroom.
	gasLimitCastVote = uint64(300_000)

	// gasLimitSetMerkleRoot is the gas limit for the setMerkleRoot transaction.
	gasLimitSetMerkleRoot = uint64(100_000)
)

type Client struct {
	ethClient   *ethclient.Client
	privateKey  *ecdsa.PrivateKey
	fromAddress common.Address
	contractABI abi.ABI
	contractAddr common.Address
}

func NewClient(rpcURL, privateKeyHex, contractAddress string) (*Client, error) {
	ethClient, err := ethclient.Dial(rpcURL)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to Ethereum node: %w", err)
	}

	privateKeyHex = strings.TrimPrefix(privateKeyHex, "0x")
	privateKey, err := crypto.HexToECDSA(privateKeyHex)
	if err != nil {
		return nil, fmt.Errorf("invalid private key: %w", err)
	}

	publicKey := privateKey.Public()
	publicKeyECDSA, ok := publicKey.(*ecdsa.PublicKey)
	if !ok {
		return nil, fmt.Errorf("error casting public key to ECDSA")
	}

	fromAddress := crypto.PubkeyToAddress(*publicKeyECDSA)

	parsedABI, err := abi.JSON(strings.NewReader(bindings.VotingABI))
	if err != nil {
		return nil, fmt.Errorf("failed to parse ABI: %w", err)
	}

	contractAddr := common.HexToAddress(contractAddress)

	return &Client{
		ethClient:    ethClient,
		privateKey:   privateKey,
		fromAddress:  fromAddress,
		contractABI:  parsedABI,
		contractAddr: contractAddr,
	}, nil
}

func (c *Client) CastVote(
	ctx context.Context,
	nullifierHash *big.Int,
	candidateIndex *big.Int,
	a [2]*big.Int,
	b [2][2]*big.Int,
	cProof [2]*big.Int,
) (string, error) {
	input, err := c.contractABI.Pack("castVote", nullifierHash, candidateIndex, a, b, cProof)
	if err != nil {
		return "", fmt.Errorf("failed to pack castVote: %w", err)
	}

	nonce, err := c.ethClient.PendingNonceAt(ctx, c.fromAddress)
	if err != nil {
		return "", fmt.Errorf("failed to get nonce: %w", err)
	}

	gasPrice, err := c.ethClient.SuggestGasPrice(ctx)
	if err != nil {
		return "", fmt.Errorf("failed to get gas price: %w", err)
	}

	chainID, err := c.ethClient.ChainID(ctx)
	if err != nil {
		return "", fmt.Errorf("failed to get chain ID: %w", err)
	}

	gasLimit := gasLimitCastVote

	tx := types.NewTransaction(nonce, c.contractAddr, big.NewInt(0), gasLimit, gasPrice, input)

	signedTx, err := types.SignTx(tx, types.NewEIP155Signer(chainID), c.privateKey)
	if err != nil {
		return "", fmt.Errorf("failed to sign transaction: %w", err)
	}

	err = c.ethClient.SendTransaction(ctx, signedTx)
	if err != nil {
		return "", fmt.Errorf("failed to send transaction: %w", err)
	}

	return signedTx.Hash().Hex(), nil
}

func (c *Client) GetCandidates(ctx context.Context) ([]string, error) {
	input, err := c.contractABI.Pack("getCandidates")
	if err != nil {
		return nil, fmt.Errorf("failed to pack getCandidates: %w", err)
	}

	output, err := c.ethClient.CallContract(ctx, ethereum.CallMsg{
		To:   &c.contractAddr,
		Data: input,
	}, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to call getCandidates: %w", err)
	}

	result, err := c.contractABI.Unpack("getCandidates", output)
	if err != nil {
		return nil, fmt.Errorf("failed to unpack getCandidates: %w", err)
	}

	candidates := result[0].([]string)
	return candidates, nil

	// var result []interface{}
	// err = c.contractABI.UnpackIntoInterface(&result, "getCandidates", output)
	// if err != nil {
	// 	return nil, fmt.Errorf("failed to unpack getCandidates: %w", err)
	// }
	//
	// candidates := result[0].([]string)
	// return candidates, nil
}

func (c *Client) GetAllVoteCounts(ctx context.Context) ([]*big.Int, error) {
	input, err := c.contractABI.Pack("getAllVoteCounts")
	if err != nil {
		return nil, fmt.Errorf("failed to pack getAllVoteCounts: %w", err)
	}

	output, err := c.ethClient.CallContract(ctx, ethereum.CallMsg{
		To:   &c.contractAddr,
		Data: input,
	}, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to call getAllVoteCounts: %w", err)
	}

	result, err := c.contractABI.Unpack("getAllVoteCounts", output)
	if err != nil {
		return nil, fmt.Errorf("failed to unpack getAllVoteCounts: %w", err)
	}

	counts := result[0].([]*big.Int)
	return counts, nil

	// var result []interface{}
	// err = c.contractABI.UnpackIntoInterface(&result, "getAllVoteCounts", output)
	// if err != nil {
	// 	return nil, fmt.Errorf("failed to unpack getAllVoteCounts: %w", err)
	// }
	//
	// counts := result[0].([]*big.Int)
	// return counts, nil
}

func (c *Client) SetMerkleRoot(ctx context.Context, merkleRoot *big.Int) (string, error) {
	input, err := c.contractABI.Pack("setMerkleRoot", merkleRoot)
	if err != nil {
		return "", fmt.Errorf("failed to pack setMerkleRoot: %w", err)
	}

	nonce, err := c.ethClient.PendingNonceAt(ctx, c.fromAddress)
	if err != nil {
		return "", fmt.Errorf("failed to get nonce: %w", err)
	}

	gasPrice, err := c.ethClient.SuggestGasPrice(ctx)
	if err != nil {
		return "", fmt.Errorf("failed to get gas price: %w", err)
	}

	chainID, err := c.ethClient.ChainID(ctx)
	if err != nil {
		return "", fmt.Errorf("failed to get chain ID: %w", err)
	}

	gasLimit := gasLimitSetMerkleRoot

	tx := types.NewTransaction(nonce, c.contractAddr, big.NewInt(0), gasLimit, gasPrice, input)

	signedTx, err := types.SignTx(tx, types.NewEIP155Signer(chainID), c.privateKey)
	if err != nil {
		return "", fmt.Errorf("failed to sign transaction: %w", err)
	}

	err = c.ethClient.SendTransaction(ctx, signedTx)
	if err != nil {
		return "", fmt.Errorf("failed to send transaction: %w", err)
	}

	return signedTx.Hash().Hex(), nil
}

func (c *Client) Close() {
	c.ethClient.Close()
}

func ParseHexToBigInt(hexStr string) (*big.Int, error) {
	hexStr = strings.TrimPrefix(hexStr, "0x")
	if hexStr == "" {
		return big.NewInt(0), nil
	}
	
	// Use big.Int's native string parser instead of hex.DecodeString
	val, ok := new(big.Int).SetString(hexStr, 16)
	if !ok {
		return nil, fmt.Errorf("invalid hex string: %s", hexStr)
	}
	
	return val, nil
}
