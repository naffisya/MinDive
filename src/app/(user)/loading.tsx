import WorkspaceLoadingShell from '../../components/workspace/WorkspaceLoadingShell';

export default function UserWorkspaceLoading() {
  return (
    <WorkspaceLoadingShell
      mode="user"
      message="Menyiapkan ruang tenangmu…"
      submessage="Mengambil pola keseharian bersama MinDive"
    />
  );
}

