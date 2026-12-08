import { createApp } from "./app.js";
const app = createApp();
app.listen(Number(process.env.PORT), () => {
    console.log(`Server listening on http://localhost:${process.env.PORT}`);
});
