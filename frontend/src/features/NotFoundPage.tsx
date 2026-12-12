import { Link } from "react-router-dom";

import { buttonClass } from "@/components/buttonStyle";
import { Card } from "@/components/Card";

export default function NotFoundPage() {
  return (
    <Card className="mx-auto mt-10 max-w-lg text-center sm:p-10">
      <span aria-hidden="true" className="glass-ball animate-float mx-auto block size-16" />
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">
        This address does not match any page. Use the menu above, or go back to the start.
      </p>
      <Link className={`mt-6 ${buttonClass()}`} to="/">
        Return home
      </Link>
    </Card>
  );
}
