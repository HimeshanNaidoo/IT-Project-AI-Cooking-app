import { useSignIn } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import { authStyles } from "../../assets/styles/auth.styles";
import { COLORS } from "../../constants/colors";

export default function AdminLogin() {
  const router = useRouter();
  const { signIn, setActive, isLoaded } = useSignIn();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (!isLoaded) return;
    setLoading(true);

    try {
      // ✅ Step 1: Sign in
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });

        // ✅ Step 2: Get Clerk Session Token
        const token = await result.createdSession.getToken();

        // ✅ Step 3: Fetch user profile from Clerk backend
        const response = await fetch("https://api.clerk.dev/v1/me", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const profile = await response.json();

        // ✅ Step 4: Read role from public metadata
        const role = profile.public_metadata?.role;

        if (role === "admin") {
          router.push("/(admin)/admin-dashboard");
        } else {
          Alert.alert("Access Denied", "You are not an Admin.");
        }
      }
    } catch (err) {
      Alert.alert("Error", err.errors?.[0]?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={authStyles.container}>
      <View style={authStyles.formContainer}>
        <Text style={authStyles.title}>Admin Login</Text>

        <TextInput
          style={authStyles.textInput}
          placeholder="Admin Email"
          placeholderTextColor={COLORS.textLight}
          autoCapitalize="none"
          onChangeText={setEmail}
        />

        <TextInput
          style={authStyles.textInput}
          placeholder="Password"
          placeholderTextColor={COLORS.textLight}
          secureTextEntry={true}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={authStyles.authButton}
          onPress={handleAdminLogin}
          disabled={loading}
        >
          <Text style={authStyles.buttonText}>
            {loading ? "Please wait..." : "Login"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
