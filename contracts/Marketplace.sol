// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/utils/ERC1155Holder.sol";

/**
 * @title Marketplace
 * @dev Fixed price marketplace for ERC-1155 NFTs with platform fees
 */
contract Marketplace is Ownable, ReentrancyGuard, ERC1155Holder {
    struct Listing {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 amount;
        uint256 price;
        bool active;
    }

    uint256 public platformFeePercentage; // in basis points (100 = 1%)
    address public platformFeeRecipient;

    mapping(uint256 => Listing) public listings;
    uint256 public listingCounter;

    event ItemListed(
        uint256 indexed listingId,
        address indexed seller,
        address indexed nftContract,
        uint256 tokenId,
        uint256 amount,
        uint256 price
    );

    event ItemSold(
        uint256 indexed listingId,
        address indexed buyer,
        address indexed seller,
        uint256 price,
        uint256 platformFee
    );

    event ItemCancelled(uint256 indexed listingId);

    event PlatformFeeUpdated(uint256 newFeePercentage);
    event PlatformFeeRecipientUpdated(address newRecipient);

    constructor(
        address _platformFeeRecipient,
        uint256 _platformFeePercentage
    ) Ownable(msg.sender) {
        require(
            _platformFeePercentage <= 1000,
            "Platform fee cannot exceed 10%"
        );
        platformFeeRecipient = _platformFeeRecipient;
        platformFeePercentage = _platformFeePercentage;
    }

    /**
     * @dev List an NFT for sale at a fixed price
     */
    function listItem(
        address nftContract,
        uint256 tokenId,
        uint256 amount,
        uint256 price
    ) external nonReentrant returns (uint256) {
        require(price > 0, "Price must be greater than 0");
        require(amount > 0, "Amount must be greater than 0");

        IERC1155 nft = IERC1155(nftContract);
        require(
            nft.balanceOf(msg.sender, tokenId) >= amount,
            "Insufficient balance"
        );
        require(
            nft.isApprovedForAll(msg.sender, address(this)),
            "Marketplace not approved"
        );

        listingCounter++;
        listings[listingCounter] = Listing({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            amount: amount,
            price: price,
            active: true
        });

        nft.safeTransferFrom(msg.sender, address(this), tokenId, amount, "");

        emit ItemListed(
            listingCounter,
            msg.sender,
            nftContract,
            tokenId,
            amount,
            price
        );

        return listingCounter;
    }

    /**
     * @dev Buy an NFT from a listing
     */
    function buyItem(uint256 listingId) external payable nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.active, "Listing not active");
        require(msg.value >= listing.price, "Insufficient payment");

        uint256 platformFee = (listing.price * platformFeePercentage) / 10000;
        uint256 sellerAmount = listing.price - platformFee;

        listing.active = false;

        IERC1155(listing.nftContract).safeTransferFrom(
            address(this),
            msg.sender,
            listing.tokenId,
            listing.amount,
            ""
        );

        (bool feeSuccess, ) = platformFeeRecipient.call{value: platformFee}(
            ""
        );
        require(feeSuccess, "Platform fee transfer failed");

        (bool sellerSuccess, ) = listing.seller.call{value: sellerAmount}("");
        require(sellerSuccess, "Seller payment failed");

        // Refund excess payment
        if (msg.value > listing.price) {
            (bool refundSuccess, ) = msg.sender.call{
                value: msg.value - listing.price
            }("");
            require(refundSuccess, "Refund failed");
        }

        emit ItemSold(
            listingId,
            msg.sender,
            listing.seller,
            listing.price,
            platformFee
        );
    }

    /**
     * @dev Cancel a listing
     */
    function cancelListing(uint256 listingId) external nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.active, "Listing not active");
        require(
            listing.seller == msg.sender || msg.sender == owner(),
            "Not authorized"
        );

        listing.active = false;

        IERC1155(listing.nftContract).safeTransferFrom(
            address(this),
            listing.seller,
            listing.tokenId,
            listing.amount,
            ""
        );

        emit ItemCancelled(listingId);
    }

    /**
     * @dev Update platform fee percentage (owner only)
     */
    function setPlatformFeePercentage(
        uint256 _platformFeePercentage
    ) external onlyOwner {
        require(
            _platformFeePercentage <= 1000,
            "Platform fee cannot exceed 10%"
        );
        platformFeePercentage = _platformFeePercentage;
        emit PlatformFeeUpdated(_platformFeePercentage);
    }

    /**
     * @dev Update platform fee recipient (owner only)
     */
    function setPlatformFeeRecipient(
        address _platformFeeRecipient
    ) external onlyOwner {
        require(_platformFeeRecipient != address(0), "Invalid address");
        platformFeeRecipient = _platformFeeRecipient;
        emit PlatformFeeRecipientUpdated(_platformFeeRecipient);
    }

    /**
     * @dev Get listing details
     */
    function getListing(
        uint256 listingId
    )
        external
        view
        returns (
            address seller,
            address nftContract,
            uint256 tokenId,
            uint256 amount,
            uint256 price,
            bool active
        )
    {
        Listing memory listing = listings[listingId];
        return (
            listing.seller,
            listing.nftContract,
            listing.tokenId,
            listing.amount,
            listing.price,
            listing.active
        );
    }

    /**
     * @dev Get total number of listings
     */
    function getTotalListings() external view returns (uint256) {
        return listingCounter;
    }
}

