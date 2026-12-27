Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
argTail = ""
For i = 0 To WScript.Arguments.Count - 1
    argTail = argTail & " """ & Replace(WScript.Arguments(i), """", """""") & """"
Next
cmd = "node """ & scriptDir & "\launch.cjs""" & argTail
On Error Resume Next
shell.Run cmd, 0, False
If Err.Number <> 0 Then
    Err.Clear
    customDir = shell.Environment("PROCESS")("AG_APP_DIR")
    agExe = ""
    If Len(customDir) > 0 And fso.FileExists(customDir & "\Antigravity.exe") Then
        agExe = customDir & "\Antigravity.exe"
    Else
        agExe = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe")
    End If
    If fso.FileExists(agExe) Then shell.Run """" & agExe & """" & argTail, 1, False
End If
