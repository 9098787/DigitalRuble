// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface AggregatorV3Interface {
    function latestRoundData() external view returns (
        uint80 roundId,
        int256 answer,
        uint256 startedAt,
        uint256 updatedAt,
        uint80 answeredInRound
    );
}

contract DigitalRuble is ERC20, Ownable {
    AggregatorV3Interface public ethUsdAggregator;
    uint256 public usdRubRate; // 8 decimals (например, 96.5 → 9650000000)

    event UsdRubRateUpdated(uint256 newRate);

    constructor(
        address initialOwner,
        address _ethUsdAggregator,
        uint256 _initialUsdRubRate
    ) ERC20("Digital Ruble", "DRUB") Ownable(initialOwner) {
        ethUsdAggregator = AggregatorV3Interface(_ethUsdAggregator);
        usdRubRate = _initialUsdRubRate;
    }

    function setUsdRubRate(uint256 newRate) external onlyOwner {
        usdRubRate = newRate;
        emit UsdRubRateUpdated(newRate);
    }

    /**
     * @notice Текущий курс wei за 1 рубль (18 decimals).
     * @dev Формула: 1e18 / (ETH/USD * USD/RUB) с учётом 8 decimals у обоих оракулов.
     */
    function getRubleRate() public view returns (uint256) {
        (, int256 ethUsdPrice,,,) = ethUsdAggregator.latestRoundData();
        require(ethUsdPrice > 0, "Invalid ETH/USD price");
        require(usdRubRate > 0, "USD/RUB rate not set");

        // Курс RUB/ETH (рублей за 1 ETH) = ethUsdPrice * usdRubRate / 1e16
        uint256 rubPerEth = (uint256(ethUsdPrice) * usdRubRate) / 1e16;
        // wei за 1 рубль = 1e18 / rubPerEth
        return 1e18 / rubPerEth;
    }

    function buy() external payable {
        require(msg.value > 0, "Send ETH");
        uint256 rate = getRubleRate();
        uint256 amount = (msg.value * 1e18) / rate;
        _mint(msg.sender, amount);
    }

    function sell(uint256 amount) external {
        require(amount > 0, "Amount > 0");
        require(balanceOf(msg.sender) >= amount, "Insufficient balance");
        uint256 rate = getRubleRate();
        uint256 ethToReturn = (amount * rate) / 1e18;
        require(address(this).balance >= ethToReturn, "Insufficient reserve");
        _burn(msg.sender, amount);
        payable(msg.sender).transfer(ethToReturn);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external onlyOwner {
        _burn(from, amount);
    }

    receive() external payable {}
}