import MessagesManager from "@/components/admin/MessagesManager";
import { getMessages } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function MessagesAdminPage() {
  const messages = await getMessages();
  return <MessagesManager initialMessages={messages} />;
}
