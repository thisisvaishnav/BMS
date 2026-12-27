import { client } from "@repo/prisma/client";
import { createApp } from "./app";

const app = createApp(client.user);

app.listen(3001, () => {
  console.log("Server is running on port 3001");
});
