# Coding problems

`build.py` turns `level2.py`, `level3.py` and `level4.py` into `data/<id>.json`, which the server loads at start.

Each problem has a statement (English and Bangla), a sample, a generator for the hidden cases and a reference
solution `solve`. Most also have `brute`, a slow but obviously correct solution: the build checks that `solve` and
`brute` agree on every case brute can handle, and stops if they ever differ. The generator uses a fixed seed, so
rebuilding never changes the tests by accident.

**Format (every problem):** the input starts with T, the number of test cases, then T cases. The program prints
exactly one line per case. The judge sends the whole test file to the sandbox in one run and compares line by line,
so the first line that differs tells the student which case failed.

**Limits:** at most 300,000 characters of hidden input and 200,000 of expected output per problem, so a test file
stays well within what Judge0 and Piston accept and a correct Python solution finishes in well under 5 seconds.

```
python3 content-kit/problems/build.py          # rebuild data/
python3 content-kit/problems/build.py --check  # verify data/ is up to date (no writing)
```
