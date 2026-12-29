// Where settings come from: the environment, or what Hina gives a mounted module.
let source = (name: string): string | undefined => process.env[name];

export const setting = (name: string) => source(name);

export const useSettings = (values: Readonly<Record<string, string | undefined>>) => {
  source = (name) => values[name];
};
