// Third Party
import { characterImageUrl, itemImageUrl, renderTooltip, shipImageUrl } from "aa-geuthur-react";
import { ExternalLink } from "lucide-react";

/**
 * Render a link with the given URL and text, optionally with children.
 * @param url The URL to link to
 * @param text The text to display for the link
 * @param children Optional React children inside the link
 * @param external Whether the link opens in a new tab
 */
export const renderLink = ({
  url,
  text,
  children,
  external,
  className,
}: {
  url: string;
  text: string;
  children?: React.ReactNode;
  external?: boolean;
  className?: string;
}) => {
  return (
    <a
      href={url}
      className={`${className ?? ""}`}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {text}
      {children}
    </a>
  );
};

/**
 * Render a ship image with a fallback to the item icon if the render fails.
 * @param shipId The ID of the ship
 * @param shipName The name of the ship
 */
export const renderShipImage = (shipId: number, shipName: string, className?: string) => {
  return (
    <img
      src={shipImageUrl(shipId, 128)}
      alt={shipName}
      className={`${className ?? ""}`}
      loading="lazy"
      onError={(e) => {
        (e.target as HTMLImageElement).src = itemImageUrl(shipId, 64);
      }}
    />
  );
};

/**
 * Link to a killmail on zKillboard, with a tooltip.
 * @param id The ID of the killmail
 * @param name The display name for the link
 */
export function zKillboardLink({
  id,
  name,
  size = 12,
  className = "",
  externalLink = false,
}: {
  id: number;
  name: string;
  size?: number;
  className?: string;
  externalLink?: boolean;
}) {
  const url = `https://zkillboard.com/kill/${id}/`;
  return renderTooltip(
    name,
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      {name}
      {externalLink && <ExternalLink size={size} />}
    </a>,
  );
}

/**
 * Portrait of a character.
 * @param characterId The ID of the character
 * @param size The size of the image in pixels (default 32)
 */
export function renderCharacterPortrait(characterId: number, size: number = 32): React.ReactNode {
  return <img src={characterImageUrl(characterId, size)} className="rounded" />;
}
