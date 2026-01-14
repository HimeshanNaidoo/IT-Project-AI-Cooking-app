import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSignIn } from "@clerk/clerk-expo";
import { COLORS } from "../../constants/colors"; // ✅ adjust this if your colors file is elsewhere

export default function ForgotPassword() {
  const { signIn } = useSignIn();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [stage, setStage] = useState("request"); // request → verify → done
  const [loading, setLoading] = useState(false);

  const handleSendCode = async () => {
    if (!email.trim()) return Alert.alert("Error", "Please enter your email.");
    try {
      setLoading(true);
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      Alert.alert("Check your email", "We’ve sent a 6-digit code to reset your password.");
      setStage("verify");
    } catch (err) {
      console.error(err);
      Alert.alert("Error", err.errors?.[0]?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!code.trim() || !newPassword.trim())
      return Alert.alert("Error", "Please fill out all fields.");
    try {
      setLoading(true);
      await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
        password: newPassword,
      });
      Alert.alert("Success", "Your password has been reset. You can now log in.");
      setStage("done");
      setTimeout(() => router.push("/auth/sign-in"), 1500);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", err.errors?.[0]?.message || "Invalid code or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, padding: 25, justifyContent: "center" }}>
      <Text style={{ fontSize: 28, fontWeight: "bold", color: COLORS.primary, textAlign: "center", marginBottom: 20 }}>
        Forgot Password
      </Text>

      {stage === "request" && (
        <>
          <Text style={{ fontSize: 16, color: COLORS.textGray, marginBottom: 10 }}>
            Enter your registered email and we’ll send a reset code.
          </Text>

          <TextInput
            placeholder="Email address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{
              borderWidth: 1,
              borderColor: COLORS.border,
              borderRadius: 10,
              padding: 12,
              marginBottom: 15,
              fontSize: 16,
              backgroundColor: COLORS.white,
            }}
          />

          <TouchableOpacity
            onPress={handleSendCode}
            disabled={loading}
            style={{
              backgroundColor: COLORS.primary,
              padding: 15,
              borderRadius: 10,
              alignItems: "center",
            }}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600" }}>
                Send Reset Code
              </Text>
            )}
          </TouchableOpacity>
        </>
      )}

      {stage === "verify" && (
        <>
          <TextInput
            placeholder="Enter 6-digit code"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            style={{
              borderWidth: 1,
              borderColor: COLORS.border,
              borderRadius: 10,
              padding: 12,
              marginBottom: 15,
              fontSize: 16,
              backgroundColor: COLORS.white,
            }}
          />
          <TextInput
            placeholder="New password"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            style={{
              borderWidth: 1,
              borderColor: COLORS.border,
              borderRadius: 10,
              padding: 12,
              marginBottom: 15,
              fontSize: 16,
              backgroundColor: COLORS.white,
            }}
          />

          <TouchableOpacity
            onPress={handleResetPassword}
            disabled={loading}
            style={{
              backgroundColor: COLORS.primary,
              padding: 15,
              borderRadius: 10,
              alignItems: "center",
            }}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "600" }}>
                Reset Password
              </Text>
            )}
          </TouchableOpacity>
        </>
      )}

      {stage === "done" && (
        <Text style={{ textAlign: "center", fontSize: 16, marginTop: 20 }}>
          
        </Text>
      )}

      <TouchableOpacity onPress={() => router.push("/auth/sign-in")}>
        <Text style={{ color: COLORS.secondary, textAlign: "center", marginTop: 25 }}>
          Back to Login
        </Text>
      </TouchableOpacity>
    </View>
  );
}
