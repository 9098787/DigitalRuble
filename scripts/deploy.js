const hre = require("hardhat");
const axios = require("axios");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  // Адрес Chainlink ETH/USD в Sepolia
  const ETH_USD_SEPOLIA = "0x694AA1769357215DE4FAC081bf1f309aDC325306";
  const CBR_API_URL = "https://www.cbr-xml-daily.ru/daily_json.js";
  // Начальный курс USD/RUB
  const response = await axios.get(CBR_API_URL);
  const usdRub = response.data.Valute.USD.Value;
  const rateWithDecimals = Math.round(usdRub * 1e8);

  const DigitalRuble = await hre.ethers.getContractFactory("DigitalRuble");
  const contract = await DigitalRuble.deploy(
    deployer.address,
    ETH_USD_SEPOLIA,
    BigInt(rateWithDecimals)
  );
  await contract.waitForDeployment();
  console.log("DigitalRuble deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});