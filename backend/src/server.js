import { and, eq } from "drizzle-orm";
import express from "express";
import { ENV } from "./config/env.js";
import { db } from "./config/db.js";
import { favoritesTable } from "./db/schema.js";
import job from "./config/cron.js";

import multer from "multer";
import OpenAI from "openai";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

// ADMIN ROUTES
import adminRoutes from "./routes/admin.js";

const app = express();
const PORT = ENV.PORT || 5001;

app.use(cors());
app.use(express.json());

//  Multer for image upload
const upload = multer({ storage: multer.memoryStorage() });

// OpenAI Initialization
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

//  Background Cron Job (Production only)
if (ENV.NODE_ENV === "production") job.start();

//  Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true });
});

//  REGISTER ADMIN ROUTES
app.use("/api/admin", adminRoutes);



//  Add a favorite
app.post("/api/favorites", async (req, res) => {
  try {
    const { userId, recipeId, title, image, cookTime, servings } = req.body;

    if (!userId || !recipeId || !title) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const newFavorite = await db
      .insert(favoritesTable)
      .values({
        userId,
        recipeId,
        title,
        image,
        cookTime,
        servings,
      })
      .returning();

    res.status(201).json(newFavorite[0]);
  } catch (error) {
    console.log("Error adding favorite", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

//  Get favorites
app.get("/api/favorites/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const userFavorites = await db
      .select()
      .from(favoritesTable)
      .where(eq(favoritesTable.userId, userId));

    res.status(200).json(userFavorites);
  } catch (error) {
    console.log("Error fetching favorites", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

//  Remove favorite
app.delete("/api/favorites/:userId/:recipeId", async (req, res) => {
  try {
    const { userId, recipeId } = req.params;

    await db
      .delete(favoritesTable)
      .where(
        and(
          eq(favoritesTable.userId, userId),
          eq(favoritesTable.recipeId, parseInt(recipeId))
        )
      );

    res.status(200).json({ message: "Favorite removed successfully" });
  } catch (error) {
    console.log("Error removing favorite", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});



app.post("/api/analyze-dish", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const base64Img = req.file.buffer.toString("base64");

    const prompt = `
      You are a professional chef AI.
      Identify the dish from this picture and return ONLY valid JSON:
      {
        "dishName": "",
        "ingredients": [],
        "steps": [],
        "youtubeLink": ""
      }
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${base64Img}` }
            }
          ]
        }
      ]
    });

    const output = completion.choices?.[0]?.message?.content || "{}";

    let jsonResponse;
    try {
      jsonResponse = JSON.parse(output);
    } catch {
      jsonResponse = {
        dishName: "Unknown",
        ingredients: [],
        steps: [],
        youtubeLink: ""
      };
    }

    res.json(jsonResponse);

  } catch (error) {
    console.error("Error analyzing dish:", error);
    res.status(500).json({ error: "Failed to analyze dish" });
  }
});



app.listen(PORT, () => {
  console.log(`✅ Server is running on PORT: ${PORT}`);
});
