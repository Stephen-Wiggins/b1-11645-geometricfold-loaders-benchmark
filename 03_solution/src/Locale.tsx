import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  type ReactNode,
} from "react";
type Locale = "zh" | "en";
const key = "GeometricFold.locale";
const Language = createContext<{ cn: boolean; choose: (lang: Locale) => void }>(
  { cn: true, choose: () => {} },
);
export const useLanguage = () => useContext(Language);

function initial(): Locale {
  try {
    return localStorage.getItem(key) === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(initial);
  const cn = language === "zh";
  useLayoutEffect(() => {
    document.documentElement.lang = cn ? "zh-CN" : "en";
    document.title = "GeometricFold · " + (cn ? "几何动势" : "Motion studies");
  }, [cn]);
  const choose = (lang: Locale) => {
    setLanguage(lang);
    try {
      localStorage.setItem(key, lang);
    } catch {
      /* Storage is optional for local files. */
    }
  };
  return (
    <Language.Provider value={{ cn, choose }}>{children}</Language.Provider>
  );
}

export function Languages() {
  const { cn, choose } = useLanguage();
  return (
    <div
      className="languages"
      role="group"
      aria-label={cn ? "界面语言" : "Interface language"}
    >
      <button
        type="button"
        lang="zh-CN"
        aria-label="简体中文"
        title="简体中文"
        data-testid="lang-zh"
        aria-pressed={cn}
        onClick={() => choose("zh")}
      >
        中<span>文</span>
      </button>
      <button
        type="button"
        lang="en"
        aria-label="English"
        title="English"
        data-testid="lang-en"
        aria-pressed={!cn}
        onClick={() => choose("en")}
      >
        EN
      </button>
    </div>
  );
}
