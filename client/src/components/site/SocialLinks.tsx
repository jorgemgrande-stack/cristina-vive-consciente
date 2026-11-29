import { Facebook, Instagram, Mail, Rss, Youtube } from "lucide-react";
import SiteLink from "@/components/site/SiteLink";
import { useSiteGlobal } from "@/lib/siteGlobal";

const FOOTER_LINK =
  "inline-flex size-11 items-center justify-center border border-[oklch(0.38_0.02_55)] text-[oklch(0.72_0.06_60)] transition-colors hover:border-[oklch(0.72_0.06_148)] hover:text-[oklch(0.72_0.06_148)]";
const CONTACT_LINK =
  "inline-flex min-h-11 items-center gap-2 text-sm font-body text-[oklch(0.42_0.04_60)] transition-colors hover:text-[oklch(0.40_0.08_148)]";

export default function SocialLinks({ variant }: { variant: "footer" | "contact" }) {
  const { footer } = useSiteGlobal();
  const isFooter = variant === "footer";
  const networks = [
    { url: footer.instagram, label: "Instagram", icon: Instagram },
    { url: footer.facebook, label: "Facebook", icon: Facebook },
    { url: footer.blogger, label: "Blogger", icon: Rss },
    { url: footer.youtube, label: "YouTube", icon: Youtube },
  ];
  if (isFooter && footer.contactEmail) {
    networks.push({ url: `mailto:${footer.contactEmail}`, label: "Email", icon: Mail });
  }

  return (
    <div className={isFooter ? "flex flex-wrap gap-2" : "flex flex-wrap gap-x-5 gap-y-1"}>
      {networks.filter(({ url }) => url).map(({ url, label, icon: Icon }) => (
        <SiteLink
          key={label}
          href={url}
          className={isFooter ? FOOTER_LINK : CONTACT_LINK}
          aria-label={label}
        >
          <Icon size={16} aria-hidden="true" />
          {!isFooter && <span>{label}</span>}
        </SiteLink>
      ))}
    </div>
  );
}
