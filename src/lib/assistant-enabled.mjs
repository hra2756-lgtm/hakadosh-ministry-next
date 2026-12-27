// Keep this feature check independent of the chatbot's Bible and content loaders.
export const assistantEnabled = (env = process.env) => env.ASSISTANT_ENABLED === 'true' && ((!env.VERCEL && env.NODE_ENV === 'development') || (env.VERCEL === '1' && env.VERCEL_ENV === 'production'))
