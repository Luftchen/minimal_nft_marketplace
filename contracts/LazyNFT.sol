// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title LazyNFT
 * @dev ERC-1155 NFT with Lazy Minting support
 * Allows creators to sign metadata off-chain and mint on-demand
 */
contract LazyNFT is ERC1155, Ownable {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    struct LazyMintVoucher {
        address creator;
        uint256 tokenId;
        uint256 supply;
        string uri;
        uint256 nonce;
        uint256 deadline;
    }

    mapping(uint256 => bool) public usedNonces;
    mapping(uint256 => address) public tokenCreators;
    mapping(uint256 => uint256) public tokenSupplies;
    mapping(uint256 => string) private _tokenURIs;

    event LazyMint(
        address indexed creator,
        uint256 indexed tokenId,
        uint256 amount,
        string uri
    );

    constructor(
        string memory baseURI
    ) ERC1155(baseURI) Ownable(msg.sender) {}

    /**
     * @dev Mint NFT using a signed voucher (Lazy Mint)
     * @param voucher The lazy mint voucher
     * @param signature The signature from the creator
     * @param amount The amount to mint
     */
    function lazyMint(
        LazyMintVoucher calldata voucher,
        bytes calldata signature,
        uint256 amount
    ) external {
        require(block.timestamp <= voucher.deadline, "Voucher expired");
        require(!usedNonces[voucher.nonce], "Nonce already used");
        require(amount > 0, "Amount must be greater than 0");
        require(amount <= voucher.supply, "Amount exceeds supply");

        bytes32 hash = keccak256(
            abi.encodePacked(
                "\x19\x01",
                _domainSeparatorV4(),
                keccak256(
                    abi.encode(
                        keccak256(
                            "LazyMintVoucher(address creator,uint256 tokenId,uint256 supply,string uri,uint256 nonce,uint256 deadline)"
                        ),
                        voucher.creator,
                        voucher.tokenId,
                        voucher.supply,
                        keccak256(bytes(voucher.uri)),
                        voucher.nonce,
                        voucher.deadline
                    )
                )
            )
        );

        // EIP-712署名の場合は、toEthSignedMessageHash()を使用しない
        // hashは既にEIP-712のメッセージハッシュなので、直接recoverする
        address signer = hash.recover(signature);
        require(signer == voucher.creator, "Invalid signature");

        usedNonces[voucher.nonce] = true;

        if (tokenCreators[voucher.tokenId] == address(0)) {
            tokenCreators[voucher.tokenId] = voucher.creator;
            tokenSupplies[voucher.tokenId] = voucher.supply;
            _setURI(voucher.tokenId, voucher.uri);
        }

        _mint(msg.sender, voucher.tokenId, amount, "");

        emit LazyMint(voucher.creator, voucher.tokenId, amount, voucher.uri);
    }

    /**
     * @dev Get the domain separator for EIP-712
     */
    function _domainSeparatorV4() internal view returns (bytes32) {
        return
            keccak256(
                abi.encode(
                    keccak256(
                        "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
                    ),
                    keccak256(bytes("LazyNFT")),
                    keccak256(bytes("1")),
                    block.chainid,
                    address(this)
                )
            );
    }

    /**
     * @dev Set URI for a specific token
     */
    function _setURI(uint256 tokenId, string memory tokenURI) internal {
        _tokenURIs[tokenId] = tokenURI;
    }

    /**
     * @dev Get URI for a specific token
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        string memory tokenURI = _tokenURIs[tokenId];
        if (bytes(tokenURI).length > 0) {
            return tokenURI;
        }
        return super.uri(tokenId);
    }

    /**
     * @dev Get creator of a token
     */
    function getCreator(uint256 tokenId) external view returns (address) {
        return tokenCreators[tokenId];
    }

    /**
     * @dev Get total supply of a token
     */
    function getSupply(uint256 tokenId) external view returns (uint256) {
        return tokenSupplies[tokenId];
    }
}

