export const H2 = ({ id, children }: { id: string; children: string }) => <h2 id={id}>{children}</h2>;

export const Out = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
