import 'react-native-url-polyfill/auto';

import Constants from 'expo-constants';
import {
  Account,
  AppwriteException,
  Client,
  Databases,
  ID,
  Query,
} from 'react-native-appwrite';

import { AuthError } from '@/domain/errors';

const appwriteEndpoint =
  process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT?.trim() ?? '';
const appwriteProjectId =
  process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID?.trim() ?? '';
const appwriteRealtimeEndpoint =
  process.env.EXPO_PUBLIC_APPWRITE_REALTIME_ENDPOINT?.trim() ?? '';

const appwritePlatform =
  process.env.EXPO_PUBLIC_APPWRITE_PLATFORM?.trim() ||
  Constants.expoConfig?.ios?.bundleIdentifier ||
  Constants.expoConfig?.android?.package ||
  Constants.expoConfig?.slug ||
  'deber7';

export const APPWRITE_DATABASE_ID =
  process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID?.trim() || 'marketplace';

export const APPWRITE_COLLECTIONS = {
  PROFILES:
    process.env.EXPO_PUBLIC_APPWRITE_PROFILES_COLLECTION_ID?.trim() ||
    'profiles',
  PRODUCTS:
    process.env.EXPO_PUBLIC_APPWRITE_PRODUCTS_COLLECTION_ID?.trim() ||
    'products',
  CONVERSATIONS:
    process.env.EXPO_PUBLIC_APPWRITE_CONVERSATIONS_COLLECTION_ID?.trim() ||
    'conversations',
  MESSAGES:
    process.env.EXPO_PUBLIC_APPWRITE_MESSAGES_COLLECTION_ID?.trim() ||
    'messages',
} as const;

export const isAppwriteConfigured =
  appwriteEndpoint.length > 0 &&
  appwriteProjectId.length > 0 &&
  !appwriteProjectId.includes('your-project-id');

const fallbackEndpoint = 'https://cloud.appwrite.io/v1';
const fallbackProjectId = 'placeholder-project-id';

export const client = new Client()
  .setEndpoint(isAppwriteConfigured ? appwriteEndpoint : fallbackEndpoint)
  .setProject(isAppwriteConfigured ? appwriteProjectId : fallbackProjectId)
  .setPlatform(appwritePlatform);

if (isAppwriteConfigured && appwriteRealtimeEndpoint.length > 0) {
  client.setEndpointRealtime(appwriteRealtimeEndpoint);
}

export const account = new Account(client);
export const databases = new Databases(client);

export { AppwriteException, Client, Account, Databases, ID, Query };

export function assertAppwriteConfigured(): void {
  if (!isAppwriteConfigured) {
    throw new AuthError(
      'Appwrite no está configurado. Define EXPO_PUBLIC_APPWRITE_ENDPOINT y EXPO_PUBLIC_APPWRITE_PROJECT_ID en tu archivo .env.',
      'PROVIDER_NOT_CONFIGURED'
    );
  }
}

export function isAppwriteNotFoundError(error: unknown): boolean {
  return error instanceof AppwriteException && error.code === 404;
}
