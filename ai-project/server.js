require("dotenv").config();

const express = require("express");
const redis = require("redis");
const rateLimit = require("express-rate-limit");

async function startServer() {
    try {
        // Import Gemini package
        const { GoogleGenAI } = await import("@google/genai");

        const app = express();

        // Gemini Config
        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        // Middleware
        app.use(express.json());
        app.use(express.static("public"));

        // Rate Limiting
        const limiter = rateLimit({
            windowMs: 1 * 60 * 1000, // 1 minute
            max: 5,
            message: "Too many requests, try again after 1 minute"
        });

        app.use(limiter);

        // Redis Connection
        const client = redis.createClient();

        client.on("error", (err) => {
            console.log("Redis Error:", err.message);
        });

        await client.connect();
        console.log("Redis Connected");

        // API Route
        app.post("/ask-ai", async (req, res) => {
            const question = req.body.question;

            console.log("API Hit Received");

            if (!question) {
                return res.status(400).json({
                    error: "Question is required"
                });
            }

            try {
                // Check Redis Cache
                const cachedData = await client.get(question);

                if (cachedData) {
                    console.log("Response served from Redis Cache");

                    return res.json({
                        source: "Redis Cache",
                        answer: cachedData
                    });
                }

                console.log("Calling Gemini API...");

                // Gemini API Call
                const response = await ai.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: question
                });

                const finalAnswer = response.text;

                console.log("Gemini API Response Generated");

                // Store in Redis Cache
                await client.set(question, finalAnswer);

                console.log("Response Stored in Redis");

                res.json({
                    source: "Gemini API",
                    answer: finalAnswer
                });

            } catch (error) {
                  console.log("Full Gemini Error:", error);

                  res.status(500).json({
                      error: error.message
                  });
              }
        });

        // Start Server
        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.log("Startup Error:", error.message);
    }
}

startServer();
