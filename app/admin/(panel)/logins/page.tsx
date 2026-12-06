import ShopLoginTool from "@/components/ShopLoginTool";
import { getOrigin } from "@/lib/origin";

export default async function AdminLogins() {
  const origin = await getOrigin();
  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Shop logins</h1>
      <p className="mb-5 mt-2 max-w-xl text-muted">
        After you verify a shop on WhatsApp, create its login here and send the message. Use the other tab when a shopkeeper forgets the password.
      </p>
      <ShopLoginTool origin={origin} />
    </div>
  );
}
