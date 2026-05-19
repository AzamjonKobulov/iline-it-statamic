<?php

namespace App\Console\Commands;

use Illuminate\Foundation\Console\ServeCommand as BaseServeCommand;

use function Illuminate\Support\php_binary;

class ServeCommand extends BaseServeCommand
{
    protected function port()
    {
        $port = $this->input->getOption('port');

        if (is_null($port)) {
            [, $port] = $this->getHostAndPort();
        }

        $port = $port ?: 8080;

        return $port + $this->portOffset;
    }

    /**
     * Disable OPcache for the built-in server (avoids stale bytecode on OneDrive/Windows).
     */
    protected function serverCommand()
    {
        $server = file_exists(base_path('server.php'))
            ? base_path('server.php')
            : __DIR__.'/../../../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php';

        return [
            php_binary(),
            '-d',
            'opcache.enable=0',
            '-S',
            $this->host().':'.$this->port(),
            $server,
        ];
    }
}
