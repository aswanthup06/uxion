import nextConfig from "eslint-config-next";
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "scripts/**",
      "supabase/**",
    ],
  },
  ...nextConfig,
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react/no-unescaped-entities": "off",
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/__tests__/**", "src/lib/supabase/locations-data.ts"],
    rules: {
      "max-lines": [
        "warn",
        { max: 400, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/app/**/*.tsx"],
    ignores: ["src/app/components/Checkbox.tsx"],
    rules: {
      "no-restricted-syntax": [
        "warn",
        {
          selector:
            "JSXOpeningElement[name.name='input']:has(JSXAttribute[name.name='type'][value.value='checkbox'])",
          message:
            "Use the shared <Checkbox /> component from '@/app/components/Checkbox' instead of a raw <input type=\"checkbox\">.",
        },
        {
          selector:
            "JSXAttribute[name.name='className'] Literal[value=/(?:^|\\s)(?:[a-z-]+:)*border(?:-[a-z0-9/\\[\\]-]+)?(?:\\s|$)/]",
          message:
            "Borderless design system: avoid `border` / `border-*` classes; use tonal surface contrast (`bg-surface-*`) instead.",
        },
      ],
    },
  },
  {
    files: ["src/app/profile/modals/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXOpeningElement[name.name='input']:has(JSXAttribute[name.name='type'][value.value='checkbox'])",
          message:
            "Use the shared <Checkbox /> component from '@/app/components/Checkbox' instead of a raw <input type=\"checkbox\">.",
        },
      ],
    },
  },
];

export default eslintConfig;
