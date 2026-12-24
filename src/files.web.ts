// Keep file access local. The shared backup screen validates the JSON before import.
export const files = {
  async save(name: string, json: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return true;
  },
  pick(): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const el = document.createElement("input");
      el.type = "file";
      el.accept = ".json,application/json";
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
