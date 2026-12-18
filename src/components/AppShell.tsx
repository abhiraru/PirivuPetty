import { signOut } from "@/lib/auth";
import { BottomTabs, type TabItem } from "./BottomTabs";
import { Icon } from "./ui/Icon";
import { SidebarShell, type NavGroup, type NavItem } from "./SidebarShell";

function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      <button className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-hero-fg/80 transition hover:bg-[var(--hero-soft)] hover:text-hero-fg">
        <Icon name="out" className="h-4 w-4 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.9]" />
        <span>Sign out</span>
      </button>
    </form>
  );
}

export function AppShell({
  title,
  userName,
  links = [],
  groups,
  festival,
  bottomTabs,
  children,
}: {
  title: string;
  userName: string;
  links?: NavItem[];
  groups?: NavGroup[];
  festival?: { name: string; status: string } | null;
  bottomTabs?: TabItem[];
  children: React.ReactNode;
}) {
  const navGroups: NavGroup[] = groups ?? (links.length ? [{ title: "Navigation", items: links }] : []);
  return (
    <>
      <SidebarShell
        title={title}
        userName={userName}
        groups={navGroups}
        festival={festival}
        hasBottomTabs={Boolean(bottomTabs?.length)}
        signOutSlot={<SignOutButton />}
        drawerSignOutSlot={<SignOutButton />}
      >
        {children}
      </SidebarShell>
      {bottomTabs && <BottomTabs items={bottomTabs} />}
    </>
  );
}
