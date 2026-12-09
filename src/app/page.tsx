import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";

// Temporary home page. The real landing page is built in Phase 9.
export default function Home() {
  return (
    <Container>
      <Card as="section" shadow="pink" className="max-w-xl">
        <h1 className="text-big">I design and build the systems behind your app</h1>
        <CardTitle className="mt-6">Under construction</CardTitle>
        <p className="text-muted">
          The landing page arrives in Phase 9. For now, have a look at the design system.
        </p>
        <ButtonLink href="/styleguide" className="mt-5">
          Open the styleguide →
        </ButtonLink>
      </Card>
    </Container>
  );
}
