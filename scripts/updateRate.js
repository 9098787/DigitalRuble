const { ethers } = require("ethers");
const axios = require("axios");
require("dotenv").config();

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "0xYourContractAddress";
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL;
const PRIVATE_KEY = process.env.PRIVATE_KEY;

const CBR_API_URL = "https://www.cbr-xml-daily.ru/daily_json.js";

const CONTRACT_ABI = [
  "function setUsdRubRate(uint256 newRate) external",
  "function usdRubRate() view returns (uint256)",
];

async function updateRate() {
  if (!PRIVATE_KEY || !SEPOLIA_RPC_URL) {
    console.error("❌ Задайте PRIVATE_KEY и SEPOLIA_RPC_URL в .env");
    process.exit(1);
  }

  try {
    console.log("Запрос курса USD/RUB к API ЦБ...");
    const response = await axios.get(CBR_API_URL);
    const usdRub = response.data.Valute.USD.Value;
    console.log(`Текущий курс: 1 USD = ${usdRub} RUB`);

    const rateWithDecimals = Math.round(usdRub * 1e8);

    const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wallet);

    const currentRate = await contract.usdRubRate();
    if (currentRate === BigInt(rateWithDecimals)) {
      console.log("✅ Курс не изменился, транзакция не требуется.");
      return;
    }

    console.log(`Отправка транзакции setUsdRubRate(${rateWithDecimals})...`);
    const tx = await contract.setUsdRubRate(rateWithDecimals);
    console.log("Транзакция отправлена, хеш:", tx.hash);
    await tx.wait();
    console.log("✅ Курс успешно обновлён в контракте.");
  } catch (error) {
    console.error("❌ Ошибка при обновлении курса:", error);
  }
}

updateRate();