// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },

  // =========================================================================
  // CLEAN ARCHITECTURE — Reglas de fronteras entre capas
  // =========================================================================

  // 1. DOMAIN: Núcleo puro (TypeScript puro, 0 dependencias externas y 0 capas externas)
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!(\\.\\.?/|@/domain(/|$)))',
              message:
                '[Clean Architecture] La capa domain es pura: no puede importar paquetes externos ni otras capas.',
            },
            {
              regex:
                '^(\\.\\./)+(application|infrastructure|presentation|shared|app)(/|$)',
              message:
                '[Clean Architecture] La capa domain no puede depender de capas externas mediante rutas relativas.',
            },
          ],
        },
      ],
    },
  },

  // 2. SHARED: Utilidades puras (solo puede depender de domain y de sí misma)
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!(\\.\\.?/|@/(domain|shared)(/|$)))',
              message:
                '[Clean Architecture] La capa shared solo puede importar tipos de domain y utilidades puras internas.',
            },
            {
              regex:
                '^(\\.\\./)+(application|infrastructure|presentation|app)(/|$)',
              message:
                '[Clean Architecture] La capa shared no puede importar desde application, infrastructure, presentation ni app.',
            },
          ],
        },
      ],
    },
  },

  // 3. APPLICATION: Casos de uso y DTOs (solo depende de domain, application y shared)
  {
    files: ['src/application/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!(\\.\\.?/|@/(domain|application|shared)(/|$)))',
              message:
                '[Clean Architecture] La capa application es agnóstica al proveedor y a la UI: solo puede importar de domain, application y shared.',
            },
            {
              regex: '^(\\.\\./)+(infrastructure|presentation|app)(/|$)',
              message:
                '[Clean Architecture] La capa application no puede depender de infrastructure, presentation ni app.',
            },
          ],
        },
      ],
    },
  },

  // 4. INFRASTRUCTURE: Adaptadores concretos e inyección de dependencias
  {
    files: ['src/infrastructure/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/presentation', '@/presentation/*', '@/app', '@/app/*'],
              message:
                '[Clean Architecture] La capa infrastructure no puede depender de presentation ni de app.',
            },
            {
              regex: '^(\\.\\./)+(presentation|app)(/|$)',
              message:
                '[Clean Architecture] La capa infrastructure no puede importar de presentation ni de app.',
            },
          ],
        },
      ],
    },
  },

  // 4b. Los adaptadores de proveedores no deben importar el contenedor DI
  {
    files: ['src/infrastructure/supabase/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/presentation',
                '@/presentation/*',
                '@/app',
                '@/app/*',
                '@/infrastructure/di',
                '@/infrastructure/di/*',
              ],
              message:
                '[Clean Architecture] Los adaptadores de Supabase no pueden depender de presentation, app ni del contenedor DI.',
            },
            {
              regex: '^(\\.\\./)+(presentation|app|di)(/|$)',
              message:
                '[Clean Architecture] Los adaptadores de Supabase no pueden importar de presentation, app ni del contenedor DI.',
            },
            {
              group: ['appwrite', 'appwrite/*', 'react-native-appwrite', 'react-native-appwrite/*'],
              message:
                '[Clean Architecture] Los adaptadores de Supabase no deben importar SDKs de Appwrite.',
            },
          ],
        },
      ],
    },
  },

  // 4c. Los adaptadores de Appwrite no deben depender de Supabase ni del contenedor DI
  {
    files: ['src/infrastructure/appwrite/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/presentation',
                '@/presentation/*',
                '@/app',
                '@/app/*',
                '@/infrastructure/di',
                '@/infrastructure/di/*',
                '@/infrastructure/supabase',
                '@/infrastructure/supabase/*',
                '@supabase/*',
              ],
              message:
                '[Clean Architecture] Los adaptadores de Appwrite no pueden depender de presentation, app, Supabase ni del contenedor DI.',
            },
            {
              regex: '^(\\.\\./)+(presentation|app|di|supabase)(/|$)',
              message:
                '[Clean Architecture] Los adaptadores de Appwrite no pueden importar de presentation, app, Supabase ni del contenedor DI.',
            },
          ],
        },
      ],
    },
  },

  // 5. PRESENTATION: UI, hooks y contextos (totalmente desacoplada de infrastructure y SDKs backend)
  {
    files: ['src/presentation/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/infrastructure',
                '@/infrastructure/*',
                '@/app',
                '@/app/*',
              ],
              message:
                '[Clean Architecture] La capa presentation no puede importar de infrastructure ni de app; consume casos de uso vía DependencyContext.',
            },
            {
              regex: '^(\\.\\./)+(infrastructure|app)(/|$)',
              message:
                '[Clean Architecture] La capa presentation no puede importar de infrastructure ni de app mediante rutas relativas.',
            },
            {
              group: [
                '@supabase/*',
                'appwrite',
                'appwrite/*',
                'react-native-appwrite',
                'react-native-appwrite/*',
              ],
              message:
                '[Clean Architecture] La capa presentation debe ser agnóstica al backend: no importes SDKs de Supabase ni Appwrite aquí.',
            },
          ],
        },
      ],
    },
  },

  // 6. APP (Expo Router): Rutas delgadas; solo _layout.tsx actúa como Composition Root
  {
    files: ['src/app/**/*.{ts,tsx}'],
    ignores: ['src/app/_layout.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/infrastructure', '@/infrastructure/*'],
              message:
                '[Clean Architecture] Solo src/app/_layout.tsx (Composition Root) puede importar desde infrastructure/di/container.',
            },
            {
              regex: '^(\\.\\./)+infrastructure(/|$)',
              message:
                '[Clean Architecture] Solo src/app/_layout.tsx puede acceder a infrastructure.',
            },
            {
              group: [
                '@supabase/*',
                'appwrite',
                'appwrite/*',
                'react-native-appwrite',
                'react-native-appwrite/*',
              ],
              message:
                '[Clean Architecture] Las rutas de Expo Router no deben importar SDKs de backend directamente.',
            },
          ],
        },
      ],
    },
  },

  // 6b. Composition Root (src/app/_layout.tsx): solo puede importar el contenedor DI, nunca adaptadores directos
  {
    files: ['src/app/_layout.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/infrastructure/supabase',
                '@/infrastructure/supabase/*',
                '@supabase/*',
                'appwrite',
                'appwrite/*',
                'react-native-appwrite',
                'react-native-appwrite/*',
              ],
              message:
                '[Clean Architecture] El Composition Root solo debe importar el contenedor DI (@/infrastructure/di/container), nunca clientes ni repositorios concretos.',
            },
          ],
        },
      ],
    },
  },
]);
