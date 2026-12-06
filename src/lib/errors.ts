// Turns the error codes raised in the database functions into messages people can act on.
const messages: Record<string, string> = {
  daily_swipe_limit: "You've seen your 5 free profiles for today. Go Premium for unlimited swipes, or come back tomorrow.",
  free_message_limit: "Chat is for paid members. Go Premium, or unlock this chat with 20 coins.",
  not_enough_coins: "You don't have enough coins. Buy more on the Premium page.",
  premium_required: "This is a Premium feature.",
  nothing_to_rewind: "Only your last pass can be undone.",
  photo_limit: "You can add up to 6 photos.",
  blocked: "You can't message this person.",
  banned: "Your account has been suspended. Contact support if you think this is a mistake.",
  not_signed_in: "Your session ended. Please log in again.",
  email_not_verified: "Confirm your email first: open the link we sent you, or send a new one from the banner at the top.",
  not_found: "That person or chat isn't available any more.",
};

export type ErrorCode = keyof typeof messages;

export function errorCode(message: string | undefined): string {
  if (!message) return "unknown";
  return Object.keys(messages).find((code) => message.includes(code)) ?? "unknown";
}

export function friendlyError(message: string | undefined): string {
  return messages[errorCode(message)] ?? "Something went wrong. Please try again.";
}
