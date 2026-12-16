import WorkspaceLoadingShell from '../../components/workspace/WorkspaceLoadingShell';

export default function AdminWorkspaceLoading() {
  return (
    <WorkspaceLoadingShell
      mode="admin"
      message="Memuat panel admin…"
      submessage="Mengambil metrik platform dan direktori"
    />
  );
}
