<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Dataset integration

The parent integrated `runOpenData` into `executeTool` and the public try endpoint through the shared execution pipeline. The runtime preloads 155,570 GeoNames postal-place rows and 183,214 Razorpay IFSC rows from normalized gzip files. Cache input hashes include the `source-version-2026-12-04-full` salt so records from the obsolete sample fixtures do not answer current full-source requests.

Source archives and normalized files were uploaded to Manus-managed public object storage. Durable paths and successful upload receipts are retained in `DATASET_STORAGE_RECEIPTS.txt`; source versions, licenses, source hashes and normalized counts are in `DATASETS.md`. These are public directories, not workspace credentials.

The seven adapter tests passed as part of the 26-test suite. Source archive coverage is complete for the downloaded members, not certified national completeness. GeoNames is not the official India Post registry. PAN format and GSTIN checksum validity do not establish registry existence. HSN/SAC remains only a two-row classification sample, with no tax rates and no verified full-source redistribution license. End-to-end load/performance acceptance remains open.
