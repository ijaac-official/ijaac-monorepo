import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { JUSTIFIED_SX } from "@/lib/text";

export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Box component="section" aria-labelledby={`${id}-h`} sx={{ mb: 5, scrollMarginTop: 96 }} id={id}>
      <Typography id={`${id}-h`} variant="h5" component="h2" fontWeight={600} gutterBottom>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="body1" paragraph>
      {children}
    </Typography>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <Box component="ul" sx={{ pl: 3, mt: 0, mb: 2, "& li": { ...JUSTIFIED_SX, mb: 0.75, lineHeight: 1.75 } }}>
      {items.map((item, i) => (
        <Typography component="li" variant="body1" key={i}>
          {item}
        </Typography>
      ))}
    </Box>
  );
}
