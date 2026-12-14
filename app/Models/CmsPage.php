<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CmsPage extends Model
{
    protected $table = 'cms_pages';
    protected $primaryKey = 'slug';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'slug',
        'nav_group',
        'menu_label',
        'path',
        'eyebrow',
        'title',
        'lead',
        'updated_label',
        'sections',
        'sort',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'sections' => 'array',
            'sort' => 'integer',
        ];
    }

    public function presented(): array
    {
        return [
            'slug' => $this->slug,
            'navGroup' => $this->nav_group,
            'menuLabel' => $this->menu_label,
            'path' => $this->path,
            'eyebrow' => $this->eyebrow ?? '',
            'title' => $this->title,
            'lead' => $this->lead ?? '',
            'updatedLabel' => $this->updated_label ?? '',
            'sections' => is_array($this->sections) ? array_values($this->sections) : [],
            'sort' => (int) $this->sort,
            'status' => $this->status,
            'updatedAt' => $this->updated_at?->toISOString(),
        ];
    }
}
