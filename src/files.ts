import { NativeModules } from "react-native";
export const files: {
  save(name: string, json: string): Promise<boolean | null>;
  pick(): Promise<string | null>;
} = NativeModules.EasyDebutBackup;
