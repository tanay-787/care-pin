import { View, ActivityIndicator } from "react-native";
import { trpc } from "@/utils/trpc";
import { Button, Card, Input, Checkbox, Text } from "heroui-native";

export default function Index() {
  const { data: health, isLoading } = trpc.health.useQuery();
  const { data: greeting } = trpc.greet.useQuery({ name: "Sister Sunita" });

  return (
    <View className="flex-1 items-center justify-center bg-slate-50 p-6">
      <Card className="w-full max-w-sm bg-white shadow-md border-none">
        <Card.Header className="items-center pb-0 pt-6 px-6 flex-col">
          <View className="w-14 h-14 rounded-full bg-teal-100 items-center justify-center mb-2">
            <Text className="text-teal-600 font-black text-2xl">CP</Text>
          </View>
          <Card.Title className="text-2xl font-bold text-slate-800">CarePin Nurse</Card.Title>
          <Card.Description className="text-sm text-slate-500 mt-1">Sign in to manage your visits</Card.Description>
        </Card.Header>

        <Card.Body className="px-6 py-6 flex-col gap-4">
          <Input placeholder="Enter your email" aria-label="Email" variant="primary" />
          <Input placeholder="Enter your password" secureTextEntry aria-label="Password" variant="primary" />
          <View className="flex-row justify-between items-center py-2 px-1">
            <Checkbox>
              <Checkbox.Indicator />
              <Text className="text-sm text-slate-600 pl-2">Remember me</Text>
            </Checkbox>
            <Text className="text-sm text-blue-600 font-medium">Forgot password?</Text>
          </View>
        </Card.Body>

        <Card.Footer className="px-6 pb-6 pt-0 flex-col gap-4">
          <Button variant="primary">
            <Button.Label className="font-semibold text-lg">Sign in</Button.Label>
          </Button>

          <View className="w-full h-[1px] bg-slate-200 my-2" />

          <View className="bg-slate-50 w-full p-4 rounded-xl border border-slate-100 flex-col gap-2">
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-slate-500">tRPC Status:</Text>
              {isLoading ? (
                <ActivityIndicator color="#0f766e" size="small" />
              ) : health ? (
                <Text className="text-sm font-semibold text-teal-600">{health?.status?.toUpperCase() || "READY"}</Text>
              ) : (
                <Text className="text-sm font-semibold text-red-500">ERROR</Text>
              )}
            </View>
            {greeting && (
              <View className="pt-2 mt-2 border-t border-slate-200">
                <Text className="text-xs text-slate-600">{greeting.greeting}</Text>
              </View>
            )}
            <View className="pt-2 mt-2 border-t border-slate-200">
              <Text className="text-xs text-slate-400">API: {process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000"}</Text>
            </View>
          </View>
        </Card.Footer>
      </Card>
    </View>
  );
}
