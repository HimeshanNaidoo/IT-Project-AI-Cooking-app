import { Router } from "express";
import { db } from "../config/db.js";
import { favoritesTable } from "../db/schema.js";
import { eq } from "drizzle-orm";

const router = Router();

/*  Get ALL users + their favorites (REAL admin view) */
router.get("/all-users", async (req, res) => {
  try {
    const favorites = await db.select().from(favoritesTable);

    // Group by userId
    const grouped = {};

    favorites.forEach((fav) => {
      if (!grouped[fav.userId]) {
        grouped[fav.userId] = {
          userId: fav.userId,
          favorites: [],
        };
      }
      grouped[fav.userId].favorites.push(fav);
    });

    res.json(Object.values(grouped));
  } catch (err) {
    console.log("Error fetching all users:", err);
    res.status(500).json({ error: "Failed to fetch all users" });
  }
});

/*  Get a single user + their favorites */
router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const favorites = await db
      .select()
      .from(favoritesTable)
      .where(eq(favoritesTable.userId, userId));

    res.json({ userId, favorites });
  } catch {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

/*  Get ONLY favorites for a user */
router.get("/user/:userId/favorites", async (req, res) => {
  try {
    const { userId } = req.params;

    const favs = await db
      .select()
      .from(favoritesTable)
      .where(eq(favoritesTable.userId, userId));

    res.json(favs);
  } catch {
    res.status(500).json({ error: "Failed to fetch favorites" });
  }
});

export default router;
