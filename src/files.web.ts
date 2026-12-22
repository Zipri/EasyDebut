// Local preview adapter for exercising the same confirmation flow in UI tests.
export const files = {
  async save(name: string, json: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  },
  pick(): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const el = document.createElement("input");
      el.type = "file";
      el.accept = ".json";
      el.oncancel = () => resolve(null);
      el.onchange = () => {
        const file = el.files?.[0];
        if (!file) return resolve(null);
        if (file.size > 16 * 1024 * 1024) return reject(new Error("File size"));
        file.text().then(resolve, reject);
      };
      el.click();
    });
  },
};
