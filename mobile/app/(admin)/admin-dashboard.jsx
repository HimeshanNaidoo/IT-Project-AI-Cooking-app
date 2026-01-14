import { useEffect, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { COLORS } from "@/constants/colors";

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useUser();
  const [data, setData] = useState(null);

  useEffect(() => {
    // ✅ Replace with your actual local backend IP
    fetch("http://10.0.0.159:5001/api/admin/all-users")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((err) => console.log("ADMIN ERROR:", err));
  }, []);

  return (
    <ScrollView style={{ padding: 20 }}>
      <Text style={{ fontSize: 26, fontWeight: "700", marginBottom: 20 }}>
        👑 Admin Dashboard
      </Text>

      <Text style={{ fontSize: 18, marginBottom: 10 }}>
        Logged in as Admin: {user.emailAddresses[0].emailAddress}
      </Text>

      {!data && <Text>Loading users...</Text>}

      {data &&
        data.map((u, i) => (
          <View
            key={i}
            style={{
              backgroundColor: COLORS.backgroundLight,
              padding: 15,
              marginBottom: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: COLORS.textLight,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "700", marginBottom: 8 }}>
              👤 User ID: {u.userId}
            </Text>

            <Text style={{ fontSize: 14, marginBottom: 5 }}>
              ⭐ Total Favorites: {u.favorites.length}
            </Text>

            {u.favorites.map((fav, idx) => (
              <View
                key={idx}
                style={{
                  backgroundColor: COLORS.white,
                  padding: 10,
                  borderRadius: 8,
                  marginBottom: 6,
                }}
              >
                <Text style={{ fontWeight: "600" }}>{fav.title}</Text>
                <Text style={{ color: COLORS.textLight }}>
                  Recipe ID: {fav.recipeId}
                </Text>
              </View>
            ))}
          </View>
        ))}
    </ScrollView>
  );
}
