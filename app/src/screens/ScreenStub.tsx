interface ScreenStubProps {
  name: string;
}

/** Placeholder screen body — no game content yet (scaffolding only). */
export function ScreenStub({ name }: ScreenStubProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
      <h1 className="text-2xl font-bold">{name}</h1>
      <p className="text-sm text-muted-foreground">
        Scaffolding — no game content yet
      </p>
    </div>
  );
}
