// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ILazyNFT {
    struct LazyMintVoucher {
        address creator;
        uint256 tokenId;
        uint256 supply;
        string uri;
        uint256 nonce;
        uint256 deadline;
    }

    function lazyMint(
        LazyMintVoucher calldata voucher,
        bytes calldata signature,
        uint256 amount
    ) external;

    function getCreator(uint256 tokenId) external view returns (address);

    function getSupply(uint256 tokenId) external view returns (uint256);
}

