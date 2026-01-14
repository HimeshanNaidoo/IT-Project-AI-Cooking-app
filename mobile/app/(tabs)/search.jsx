import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  ScrollView,
  Linking,
  Platform,
  ActivityIndicator,
} from "react-native";
import { MealAPI } from "../../services/mealAPI";
import { useDebounce } from "../../hooks/useDebounce";
import { searchStyles } from "../../assets/styles/search.styles";
import { COLORS } from "../../constants/colors";
import { Ionicons } from "@expo/vector-icons";
import RecipeCard from "../../components/RecipeCard";
import LoadingSpinner from "../../components/LoadingSpinner";
import * as ImagePicker from "expo-image-picker";
import { Camera } from "expo-camera";
import * as Device from "expo-device";
import Constants from "expo-constants";
import * as FileSystem from "expo-file-system";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

const SearchScreen = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState("");

  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  //  Detect local backend IP
  useEffect(() => {
    const detectIp = async () => {
      try {
        let baseUrl;
        if (Platform.OS === "android") {
          const isEmulator = Device.isDevice === false;
          if (isEmulator) {
            baseUrl = "http://10.0.2.2:5001";
          } else {
            const expoHost =
              Constants.expoConfig?.hostUri || Constants.manifest2?.hostUri;
            const ip = expoHost?.split(":")[0];
            baseUrl = `http://${ip}:5001`;
          }
        } else {
          baseUrl = "http://localhost:5001";
        }
        setApiBaseUrl(baseUrl);
      } catch {
        setApiBaseUrl("http://localhost:5001");
      }
    };
    detectIp();
  }, []);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasCameraPermission(status === "granted");
    })();
  }, []);

  //  Analyze image with OpenAI — Updated JSON-enforced version
  const analyzeImageWithOpenAI = async (uri) => {
    try {
      setAnalyzing(true);
      setAiResult(null);

      const base64Image = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" }, // ✅ Forces strict JSON
        messages: [
          {
            role: "system",
            content: `
              You are a professional chef AI.
              Analyze the dish in the provided image and return ONLY a valid JSON object in this format:
              {
                "dishName": "string",
                "ingredients": ["list", "of", "ingredients"],
                "steps": ["list", "of", "cooking steps"],
                "youtubeLink": "optional YouTube URL"
              }
              Do not add extra commentary, introductions, or explanations.
            `,
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Analyze this dish and return only the JSON object:" },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Image}` } },
            ],
          },
        ],
      });

      const aiText = response.choices?.[0]?.message?.content?.trim() || "";
      console.log("🧠 Raw AI JSON:", aiText);

      const parsed = JSON.parse(aiText);
      setAiResult(parsed);
    } catch (error) {
      console.error("❌ Error analyzing image with OpenAI:", error);
      Alert.alert("Error", "Failed to analyze image. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  //  Open Camera
  const openCamera = async () => {
    if (hasCameraPermission === false) {
      Alert.alert("Permission Denied", "Camera access is required.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.length > 0) {
      const imageUri = result.assets[0].uri;
      await analyzeImageWithOpenAI(imageUri);
    }
  };

  //  Search recipes
  const performSearch = async (query) => {
    if (!query.trim()) {
      const randomMeals = await MealAPI.getRandomMeals(12);
      return randomMeals
        .map((meal) => MealAPI.transformMealData(meal))
        .filter((meal) => meal !== null);
    }

    const nameResults = await MealAPI.searchMealsByName(query);
    let results = nameResults;

    if (results.length === 0) {
      const ingredientResults = await MealAPI.filterByIngredient(query);
      results = ingredientResults;
    }

    return results
      .slice(0, 12)
      .map((meal) => MealAPI.transformMealData(meal))
      .filter((meal) => meal !== null);
  };

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const results = await performSearch("");
        setRecipes(results);
      } finally {
        setInitialLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (initialLoading) return;
    const handleSearch = async () => {
      setLoading(true);
      try {
        const results = await performSearch(debouncedSearchQuery);
        setRecipes(results);
      } finally {
        setLoading(false);
      }
    };
    handleSearch();
  }, [debouncedSearchQuery, initialLoading]);

  if (initialLoading) return <LoadingSpinner message="Loading recipes..." />;

  return (
    <View style={searchStyles.container}>
      {/* 🔍 Search Section */}
      <View style={searchStyles.searchSection}>
        <View style={searchStyles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color={COLORS.textLight}
            style={searchStyles.searchIcon}
          />
          <TextInput
            style={searchStyles.searchInput}
            placeholder="Search recipes, ingredients..."
            placeholderTextColor={COLORS.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              style={searchStyles.clearButton}
            >
              <Ionicons name="close-circle" size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={openCamera} style={searchStyles.cameraButton}>
            <Ionicons name="camera" size={20} color={COLORS.textLight} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 🍽️ AI Dish Results */}
      {analyzing && (
        <View style={{ alignItems: "center", marginVertical: 20 }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ color: COLORS.textLight, marginTop: 10 }}>
            🔍 Analyzing your dish...
          </Text>
        </View>
      )}

      {aiResult && !analyzing && (
        <ScrollView
          style={{
            backgroundColor: COLORS.backgroundLight,
            padding: 15,
            margin: 10,
            borderRadius: 12,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 3,
            elevation: 2,
          }}
        >
          <Text
            style={{
              fontWeight: "bold",
              fontSize: 22,
              marginBottom: 10,
              textAlign: "center",
            }}
          >
            🍽️ {aiResult.dishName || "AI Detected Dish"}
          </Text>

          <Text style={{ fontWeight: "600", marginBottom: 5 }}>🧂 Ingredients:</Text>
          {aiResult.ingredients?.length > 0 ? (
            aiResult.ingredients.map((item, idx) => <Text key={idx}>• {item}</Text>)
          ) : (
            <Text style={{ color: COLORS.textLight }}>No ingredients found.</Text>
          )}

          <Text style={{ fontWeight: "600", marginTop: 10 }}>👨‍🍳 Steps:</Text>
          {aiResult.steps?.length > 0 ? (
            aiResult.steps.map((step, idx) => (
              <Text key={idx}>
                {idx + 1}. {step}
              </Text>
            ))
          ) : (
            <Text style={{ color: COLORS.textLight }}>No steps found.</Text>
          )}

          {aiResult.youtubeLink && (
            <Text
              style={{
                marginTop: 10,
                color: COLORS.primary,
                textDecorationLine: "underline",
                textAlign: "center",
              }}
              onPress={() => Linking.openURL(aiResult.youtubeLink)}
            >
              ▶️ Watch on YouTube
            </Text>
          )}
        </ScrollView>
      )}

      {/* 📋 Recipe Results */}
      <View style={searchStyles.resultsSection}>
        <View style={searchStyles.resultsHeader}>
          <Text style={searchStyles.resultsTitle}>
            {searchQuery ? `Results for "${searchQuery}"` : "Popular Recipes"}
          </Text>
          <Text style={searchStyles.resultsCount}>{recipes.length} found</Text>
        </View>

        {loading ? (
          <View style={searchStyles.loadingContainer}>
            <LoadingSpinner message="Searching recipes..." size="small" />
          </View>
        ) : (
          <FlatList
            data={recipes}
            renderItem={({ item }) => <RecipeCard recipe={item} />}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            columnWrapperStyle={searchStyles.row}
            contentContainerStyle={searchStyles.recipesGrid}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={<NoResultsFound />}
          />
        )}
      </View>
    </View>
  );
};

export default SearchScreen;

function NoResultsFound() {
  return (
    <View style={searchStyles.emptyState}>
      <Ionicons name="search-outline" size={64} color={COLORS.textLight} />
      <Text style={searchStyles.emptyTitle}>No recipes found</Text>
      <Text style={searchStyles.emptyDescription}>
        Try adjusting your search or try different keywords
      </Text>
    </View>
  );
}
