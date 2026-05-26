const cron = require("node-cron");
const { exec } = require("child_process");

exec("node scripts/updateRate.js", (error, stdout, stderr) => {
    if (error) {
      console.error(`Ошибка выполнения: ${error}`);
      return;
    }
    console.log(stdout);
    if (stderr) console.error(stderr);
});

// Запуск каждый час
cron.schedule("0 * * * *", () => {
  console.log("Запуск обновления курса по расписанию...");
  exec("node scripts/updateRate.js", (error, stdout, stderr) => {
    if (error) {
      console.error(`Ошибка выполнения: ${error}`);
      return;
    }
    console.log(stdout);
    if (stderr) console.error(stderr);
  });
});

console.log("Планировщик запущен. Ожидание начала часа...");