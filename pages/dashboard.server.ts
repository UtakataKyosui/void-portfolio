import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { configFor, getSession, pageHeaders } from "@/lib/dashboard/auth";
import type { Run } from "@/lib/dashboard/shared";

export const revalidate = 0;

export const loader = defineHandler(async (c) => {
  for (const [key, value] of Object.entries(pageHeaders)) {
    c.header(key, value);
  }
  const config = configFor(c.req.raw, c.env);
  const login = c.req.query("login");
  const notice =
    login === "denied"
      ? "ダッシュボードの利用が許可された GitHub アカウントでログインしてください。"
      : login === "invalid"
        ? "ログインを確認できませんでした。GitHub ログインをやり直してください。"
        : login === "unavailable"
          ? "GitHub に接続できませんでした。時間をおいて再試行してください。"
          : null;
  if (config) {
    try {
      const session = await getSession(c.req.raw, config, Date.now());
      if (session) {
        const runs = await config.store.history(session.user_id);
        return {
          account: { login: session.login, csrf: session.csrf },
          runs,
          notice: null,
          loginEnabled: true,
        };
      }
      c.status(401);
      return { account: null, runs: [] as Array<Run>, notice, loginEnabled: true };
    } catch {
      c.status(503);
      return {
        account: null,
        runs: [] as Array<Run>,
        notice: "ダッシュボードに接続できませんでした。",
        loginEnabled: false,
      };
    }
  }
  c.status(503);
  return {
    account: null,
    runs: [] as Array<Run>,
    notice: "ダッシュボードは準備中です。",
    loginEnabled: false,
  };
});

export const head = defineHead(() => ({ title: "開発ダッシュボード" }));
export type Props = InferProps<typeof loader>;
