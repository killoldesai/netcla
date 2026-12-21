// Client-safe provider list: no server imports, so admin forms can use it.
export const providerIds = ["openrouter", "anthropic", "bedrock"] as const;
export type ProviderId = (typeof providerIds)[number];
export const providerLabels: Record<ProviderId, string> = {
  openrouter: "OpenRouter",
  anthropic: "Anthropic API",
  bedrock: "AWS Bedrock",
};
export function providerLabel(provider: string) {
  return providerLabels[provider as ProviderId] ?? provider;
}
