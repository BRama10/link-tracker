export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <form
        action="/api/login"
        method="post"
        className="w-full max-w-sm bg-panel border border-border rounded-2xl p-8 space-y-5"
      >
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Link Tracker</h1>
          <p className="text-sm text-neutral-400">Enter your admin password.</p>
        </div>

        <input type="hidden" name="next" value={next ?? "/dashboard"} />
        <input
          type="password"
          name="password"
          autoFocus
          required
          placeholder="Password"
          className="w-full rounded-lg bg-bg border border-border px-3 py-2 text-sm outline-none focus:border-accent"
        />

        {error ? (
          <p className="text-sm text-red-400">Incorrect password.</p>
        ) : null}

        <button
          type="submit"
          className="w-full rounded-lg bg-accent hover:bg-indigo-500 transition-colors px-3 py-2 text-sm font-medium text-white"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}
