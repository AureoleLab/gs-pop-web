# Demo Splats

Place a small `demo.spz` file in this folder to enable the built-in Load Demo action.

Place `test-scene.ply` here manually when you want to run the PLY particle demo:

```txt
public/demo-splats/test-scene.ply
```

Large model files are intentionally ignored by Git. Keep sample datasets such as
`D:\3DGS_PLY_sample_data` outside the repository and copy only the file you want
to test into this folder on each machine.

The app intentionally handles the missing file as a normal viewer error state during development.
