Unicode True
RequestExecutionLevel user
ManifestDPIAware true
Name "OmniKit"
OutFile "OmniKit-Setup-1.1.0-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\CyrusFu\OmniKit"
Icon "icon.ico"
UninstallIcon "icon.ico"
SetCompressor zlib
VIProductVersion "1.1.0.0"
VIAddVersionKey "ProductName" "OmniKit"
VIAddVersionKey "CompanyName" "CyrusFu"
VIAddVersionKey "FileDescription" "OmniKit Windows Setup"
VIAddVersionKey "FileVersion" "1.1.0.0"
VIAddVersionKey "LegalCopyright" "CyrusFu"
!include "MUI2.nsh"
!include "x64.nsh"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\OmniKit.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
!define UnKey "Software\Microsoft\Windows\CurrentVersion\Uninstall\CyrusFu.OmniKit"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK "OmniKit 需要 64 位 Windows 系统。"
    Abort
  ${EndIf}
FunctionEnd
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "OmniKit\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\OmniKit.lnk" "$INSTDIR\OmniKit.exe"
  CreateShortcut "$SMPROGRAMS\OmniKit.lnk" "$INSTDIR\OmniKit.exe"
  WriteRegStr HKCU "${UnKey}" "DisplayName" "OmniKit"
  WriteRegStr HKCU "${UnKey}" "Publisher" "CyrusFu"
  WriteRegStr HKCU "${UnKey}" "DisplayVersion" "1.1.0"
  WriteRegStr HKCU "${UnKey}" "DisplayIcon" "$INSTDIR\OmniKit.exe"
  WriteRegStr HKCU "${UnKey}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  Delete "$DESKTOP\OmniKit.lnk"
  Delete "$SMPROGRAMS\OmniKit.lnk"
  !include "installed-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UnKey}"
SectionEnd
