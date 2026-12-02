try {
    $word = [System.Runtime.InteropServices.Marshal]::GetActiveObject('Word.Application')
    Write-Host "Attached to active Word instance: $($word.Version)"
    Write-Host "Active document count: $($word.Documents.Count)"
    foreach ($doc in $word.Documents) {
        Write-Host "Doc: $($doc.Name), FullName: $($doc.FullName), Pages: $($doc.ComputeStatistics([Microsoft.Office.Interop.Word.WdStatistic]::wdStatisticPages))"
    }
} catch {
    Write-Host "Could not attach to active Word, trying New-Object..."
    try {
        $word = New-Object -ComObject Word.Application
        $word.Visible = $false
        Write-Host "New Word instance: $($word.Version)"
        $doc = $word.Documents.Open('E:\KLTN\vitoan\temp_copy.docx', $false, $true) # read-only
        Write-Host "Opened temp doc! Pages: $($doc.ComputeStatistics(2))"
        $doc.Close()
        $word.Quit()
    } catch {
        Write-Host "Error with Word: $($_.Exception.Message)"
    }
}
