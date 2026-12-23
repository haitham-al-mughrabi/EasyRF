; Robo-H — self-contained "Open in Robo-H" right-click verbs for project
; folders, .robot and .resource files (HKCU, no admin needed). The plain
; "Open with Robo-H" file-type association is registered by Tauri's NSIS
; bundler from bundle.fileAssociations; this hook adds explicit context-menu
; entries for folders (background + selected) and Robot files.

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\Classes\Directory\shell\RoboH" "" "Open in Robo-H"
  WriteRegStr HKCU "Software\Classes\Directory\shell\RoboH" "Icon" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0"
  WriteRegStr HKCU "Software\Classes\Directory\shell\RoboH\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""

  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\RoboH" "" "Open in Robo-H"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\RoboH" "Icon" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\RoboH\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%V$\""

  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.robot\shell\RoboH" "" "Open in Robo-H"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.robot\shell\RoboH" "Icon" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.robot\shell\RoboH\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""

  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.resource\shell\RoboH" "" "Open in Robo-H"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.resource\shell\RoboH" "Icon" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0"
  WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.resource\shell\RoboH\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegKey HKCU "Software\Classes\Directory\shell\RoboH"
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\RoboH"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.robot\shell\RoboH"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.resource\shell\RoboH"
!macroend
