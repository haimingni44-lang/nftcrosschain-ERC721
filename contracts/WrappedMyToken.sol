// SPDX-License-Identifier: MIT

pragma solidity ^0.8.27;

import {MyToken} from "./MyToken.sol";

contract WrappedMyToken is MyToken {
    constructor(string memory TokenName, string memory TokenSymbol)
        MyToken(TokenName, TokenSymbol)
    {}
    function mintTokenWithSpecificId(address to, uint256 tokenId) public onlyOwner {
        _safeMint(to, tokenId);
    }
}