import { View, ActivityIndicator } from "react-native";
import { trpc } from "@/utils/trpc";
import { Button, Card, Input, Text } from "heroui-native";
import { authClient } from "@/utils/auth";
import { useState } from "react";
import { router } from "expo-router";

export default function Index() {
  const { data: health, isLoading: isTrpcLoading } = trpc.health.useQuery();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignIn = async () => {
    if (!phone || !pin) {
      setError("Please enter both Phone Number and PIN.");
      return;
    }

    setIsLoading(true);
    setError("");

    // Map Phone + PIN to Email + Password
    // Better Auth requires a min password length of 8, so we pad the 4-digit PIN!
    const mappedEmail = `${phone}@nurse.carepin.com`;
    const mappedPassword = `${pin}_CarePin`;

    const { data, error: signInError } = await authClient.signIn.email({
      email: mappedEmail,
      password: mappedPassword,
    });

    setIsLoading(false);

    if (signInError) {
      setError(signInError.message || "Failed to sign in. Check your PIN.");
    } else {
      // Successfully signed in! We will set up routing later.
      alert("Signed in successfully!");
    }
  };

  return (
    <View className="flex-1 items-center justify-center bg-slate-50 p-6">
      <Card className="w-full max-w-sm bg-white shadow-md border-none">
        <Card.Header className="items-center pb-0 pt-6 px-6 flex-col">
          <View className="w-14 h-14 rounded-full bg-teal-100 items-center justify-center mb-2">
            <Text className="text-teal-600 font-black text-2xl">CP</Text>
          </View>
          <Card.Title className="text-2xl font-bold text-slate-800">CarePin Nurse</Card.Title>
          <Card.Description className="text-sm text-slate-500 mt-1">Sign in with Phone & PIN</Card.Description>
        </Card.Header>

        <Card.Body className="px-6 py-6 flex-col gap-4">
          <Input 
            placeholder="Phone Number (e.g., 9876543210)" 
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            aria-label="Phone Number" 
            variant="primary" 
          />
          <Input 
            placeholder="4-Digit PIN" 
            secureTextEntry 
            keyboardType="number-pad"
            value={pin}
            onChangeText={setPin}
            aria-label="PIN" 
            variant="primary" 
          />
          {error ? <Text className="text-red-500 text-sm font-medium px-1">{error}</Text> : null}
        </Card.Body>

        <Card.Footer className="px-6 pb-6 pt-0 flex-col gap-4">
          <Button variant="primary" onPress={handleSignIn} isDisabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Button.Label className="font-semibold text-lg">Sign in</Button.Label>
            )}
          </Button>

          <View className="w-full h-[1px] bg-slate-200 my-2" />

          <View className="bg-slate-50 w-full p-4 rounded-xl border border-slate-100 flex-col gap-2">
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-slate-500">API Status:</Text>
              {isTrpcLoading ? (
                <ActivityIndicator color="#0f766e" size="small" />
              ) : health ? (
                <Text className="text-sm font-semibold text-teal-600">ONLINE</Text>
              ) : (
                <Text className="text-sm font-semibold text-red-500">OFFLINE</Text>
              )}
            </View>
            <View className="pt-2 mt-2 border-t border-slate-200">
              <Text className="text-xs text-slate-400">Tunnel: {process.env.EXPO_PUBLIC_API_URL || "localhost"}</Text>
            </View>
          </View>
        </Card.Footer>
      </Card>
    </View>
  );
}
