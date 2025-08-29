const express = require("express");
const bodyParser = require("body-parser");
const { createClient } = require("redis");

const app = express();
app.use(bodyParser.json());

// 🔹 Connect to Redis
const client = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

client.on("error", (err) => console.error("Redis Client Error", err));

(async () => {
  await client.connect();
})();

// CREATE user
app.post("/users", async (req, res) => {
  const { id, name, email } = req.body;
  await client.hSet(`user:${id}`, { name, email });
  res.status(201).json({ id, name, email });
});

// READ all users
app.get("/users", async (req, res) => {
  const keys = await client.keys("user:*");
  const users = [];
  for (let key of keys) {
    const user = await client.hGetAll(key);
    users.push({ id: key.split(":")[1], ...user });
  }
  res.json(users);
});

// READ single user
app.get("/users/:id", async (req, res) => {
  const user = await client.hGetAll(`user:${req.params.id}`);
  if (!user.name) return res.status(404).json({ message: "User not found" });
  res.json({ id: req.params.id, ...user });
});

// UPDATE user
app.put("/users/:id", async (req, res) => {
  const { name, email } = req.body;
  await client.hSet(`user:${req.params.id}`, { name, email });
  res.json({ id: req.params.id, name, email });
});

// DELETE user
app.delete("/users/:id", async (req, res) => {
  await client.del(`user:${req.params.id}`);
  res.json({ message: "User deleted" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
