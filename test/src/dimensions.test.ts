import { ML, awaitStableState, tplTest } from "@platforma-sdk/test";
import { deepStrictEqual } from "node:assert";

tplTest.skipIf(!process.env.PL_ADDRESS).for(["Cell ID", "Cell Barcode"])(
  "counts distinct sample and %s pairs for the dense pivot",
  { timeout: 300000 },
  async (label, { helper }) => {
    const axis = (name: string, header: string) => ({
      type: "String",
      name,
      annotations: { "pl7.app/label": header },
    });
    const spec = {
      kind: "PColumn",
      name: "test/counts",
      valueType: "Int",
      annotations: { "pl7.app/label": "Raw gene expression" },
      axesSpec: [
        axis("test/sample", "Sample"),
        axis("test/cell", label),
        axis("test/gene", "Ensembl Id"),
      ],
    };
    const data = {
      '["01","A","X"]': 1,
      '["01","A","Y"]': 4,
      '["01","B","Y"]': 3,
      '["1","A","X"]': 5,
    };
    const result = await helper.renderTemplate(
      false,
      { type: "from-file", path: "../workflow/dist/tengo/tpl/test.dimensions.test.plj.gz" },
      ["dimensions"],
      (tx) => {
        const counts = tx.createStruct(
          { name: "PColumnData/Json", version: "1" },
          JSON.stringify({ keyLength: 3, data }),
        );
        tx.lockInputs(counts);
        return { spec: tx.createValue(ML.Pl.JsonObject, JSON.stringify(spec)), counts };
      },
    );
    const dimensions = await awaitStableState(
      result.computeOutput("dimensions", (a) => a?.getDataAsJson()),
      285000,
    );
    deepStrictEqual(dimensions, { rows: 4, cells: 3, genes: 2 });
  },
);
