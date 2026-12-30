const app = require("./app");

const port = Number(process.env.PORT) || 3000;

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Store running at http://localhost:${port}`);
});
